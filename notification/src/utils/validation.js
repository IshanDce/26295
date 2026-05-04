




const Joi = require('joi');

const ValidationSchemas = {
  
  
  
  createNotification: Joi.object({
    studentId: Joi.number().integer().positive().optional(),
    studentIds: Joi.array().items(Joi.number().integer().positive()).optional(),
    type: Joi.string().valid('Placement', 'Event', 'Result').required(),
    title: Joi.string().max(255).required(),
    message: Joi.string().max(5000).required(),
    metadata: Joi.object().optional(),
  }).or('studentId', 'studentIds'),

  
  
  
  markAsRead: Joi.object({
    studentId: Joi.number().integer().positive().optional(),
  }),

  
  
  
  pagination: Joi.object({
    limit: Joi.number()
      .integer()
      .min(1)
      .max(100)
      .default(20)
      .optional(),
    offset: Joi.number()
      .integer()
      .min(0)
      .default(0)
      .optional(),
  }),

  
  
  
  notificationFilter: Joi.object({
    limit: Joi.number()
      .integer()
      .min(1)
      .max(100)
      .default(20)
      .optional(),
    offset: Joi.number()
      .integer()
      .min(0)
      .default(0)
      .optional(),
    type: Joi.string()
      .valid('Placement', 'Event', 'Result')
      .optional(),
    isRead: Joi.string()
      .valid('true', 'false')
      .optional(),
  }),

  
  
  
  priorityInbox: Joi.object({
    topN: Joi.number()
      .integer()
      .min(1)
      .max(50)
      .default(10)
      .optional(),
  }),

  
  
  
  markAllAsRead: Joi.object({
    studentId: Joi.number().integer().positive().required(),
  }),
};










function validateBody(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const messages = error.details.map(detail => detail.message).join(', ');
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details,
      });
    }

    
    req.body = value;
    next();
  };
}






function validateQuery(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const messages = error.details.map(detail => detail.message).join(', ');
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details,
      });
    }

    
    req.query = value;
    next();
  };
}

module.exports = {
  ValidationSchemas,
  validateBody,
  validateQuery,
};
